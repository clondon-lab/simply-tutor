import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useImageUpload } from '../hooks/useImageUpload';
import { useAIAnalysis } from '../hooks/useAIAnalysis';
import { useAlternative } from '../hooks/useAlternative';
import { checkAndIncrementUsage, fetchRemainingUsage } from '../hooks/useUsageLimit';
import { useSession } from '../hooks/useSession';
import { parseAIResponse } from '../utils/formatResponse';
import NavBar from '../components/layout/NavBar';
import Sidebar from '../components/layout/Sidebar';
import UploadZone from '../components/app/UploadZone';
import ImagePreview from '../components/app/ImagePreview';
import ClassNotesInput from '../components/app/ClassNotesInput';
import AnalysisResult from '../components/app/AnalysisResult';
import AlternativeMethod from '../components/app/AlternativeMethod';
import FollowUpChat from '../components/app/FollowUpChat';
import LoadingSpinner from '../components/app/LoadingSpinner';
import ErrorMessage from '../components/app/ErrorMessage';

function friendlyApiError(msg) {
  if (msg === 'RATE_LIMIT') return 'Simply Tutor is busy right now. Please wait a moment and try again.';
  if (msg?.startsWith('API_ERROR_5')) return 'Something went wrong. Please try again.';
  return msg ?? 'Something went wrong. Please try again.';
}

export default function MainApp() {
  const { user, signOut } = useAuth();

  // Upload state
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [base64Image, setBase64Image] = useState(null);
  const [mediaType, setMediaType] = useState('image/jpeg');
  const prevPreviewUrl = useRef(null);

  // Notes state
  const [classNotes, setClassNotes] = useState('');
  const [practiceExample, setPracticeExample] = useState('');

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [parsedResponse, setParsedResponse] = useState(null);
  const [rawResponse, setRawResponse] = useState(null);

  // Alternative state
  const [alternatives, setAlternatives] = useState([]);
  const [isGettingAlt, setIsGettingAlt] = useState(false);
  const [altError, setAltError] = useState(null);

  // Follow-up state
  const [followUps, setFollowUps] = useState([]);
  const [isSendingFollowUp, setIsSendingFollowUp] = useState(false);

  // Usage
  const [analysesRemaining, setAnalysesRemaining] = useState(10);

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { validateFile, toBase64, getMediaType } = useImageUpload();
  const { analyzeImage, sendFollowUp } = useAIAnalysis();
  const { getAlternative } = useAlternative();
  const { sessions, activeSessionId, setActiveSessionId, addSession, updateSession, getActiveSession } = useSession();

  // Fetch remaining usage on mount
  useEffect(() => {
    if (user) {
      fetchRemainingUsage(user.id).then(setAnalysesRemaining).catch(() => {});
    }
  }, [user]);

  // Revoke object URLs to avoid memory leaks
  useEffect(() => {
    return () => {
      if (prevPreviewUrl.current) URL.revokeObjectURL(prevPreviewUrl.current);
    };
  }, []);

  function resetWorkspace() {
    if (imagePreviewUrl) {
      prevPreviewUrl.current = imagePreviewUrl;
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(null);
    setImagePreviewUrl(null);
    setBase64Image(null);
    setMediaType('image/jpeg');
    setClassNotes('');
    setPracticeExample('');
    setIsAnalyzing(false);
    setAnalysisError(null);
    setParsedResponse(null);
    setRawResponse(null);
    setAlternatives([]);
    setAltError(null);
    setFollowUps([]);
    setActiveSessionId(null);
  }

  async function handleFileSelected(file) {
    const validationError = validateFile(file);
    if (validationError) {
      setAnalysisError(validationError);
      return;
    }
    resetWorkspace();
    setAnalysisError(null);

    const url = URL.createObjectURL(file);
    setImageFile(file);
    setImagePreviewUrl(url);
    setMediaType(getMediaType(file));

    try {
      const b64 = await toBase64(file);
      setBase64Image(b64);
    } catch {
      setAnalysisError('Could not read that image. Please try a different photo.');
    }
  }

  async function handleAnalyze() {
    if (!base64Image) {
      setAnalysisError('Please upload a photo first.');
      return;
    }

    setAnalysisError(null);
    setIsAnalyzing(true);

    // Check usage limit
    let usageResult;
    try {
      usageResult = await checkAndIncrementUsage(user.id);
    } catch (err) {
      setAnalysisError(err.message);
      setIsAnalyzing(false);
      return;
    }

    if (!usageResult.allowed) {
      setAnalysesRemaining(0);
      setAnalysisError(null);
      setIsAnalyzing(false);
      return;
    }

    setAnalysesRemaining(usageResult.remaining);

    // Call AI
    try {
      const raw = await analyzeImage(base64Image, mediaType, classNotes, practiceExample);
      const parsed = parseAIResponse(raw);
      setRawResponse(raw);
      setParsedResponse(parsed);
      setFollowUps([]);
      setAlternatives([]);

      // Save to session history
      const sessionId = addSession({
        imagePreviewUrl,
        base64Image,
        mediaType,
        classNotes,
        practiceExample,
        parsedResponse: parsed,
        rawResponse: raw,
        alternatives: [],
        followUpMessages: [],
      });

      setActiveSessionId(sessionId);
    } catch (err) {
      setAnalysisError(friendlyApiError(err.message));
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleGetAlternative() {
    if (!rawResponse || !base64Image) return;
    setAltError(null);
    setIsGettingAlt(true);

    try {
      const alt = await getAlternative(base64Image, mediaType, rawResponse, classNotes, alternatives);
      const newAlts = [...alternatives, alt];
      setAlternatives(newAlts);
      if (activeSessionId) updateSession(activeSessionId, { alternatives: newAlts });
    } catch (err) {
      setAltError(friendlyApiError(err.message));
    } finally {
      setIsGettingAlt(false);
    }
  }

  async function handleSendFollowUp(question) {
    if (!base64Image || !rawResponse) return;
    const userMsg = { role: 'user', content: question };
    const newFollowUps = [...followUps, userMsg];
    setFollowUps(newFollowUps);
    setIsSendingFollowUp(true);

    const priorForApi = followUps.map(m => ({ role: m.role, content: m.content }));

    try {
      const answer = await sendFollowUp(
        base64Image, mediaType, classNotes, practiceExample, rawResponse, priorForApi, question
      );
      const assistantMsg = { role: 'assistant', content: answer };
      const updatedFollowUps = [...newFollowUps, assistantMsg];
      setFollowUps(updatedFollowUps);
      if (activeSessionId) updateSession(activeSessionId, { followUpMessages: updatedFollowUps });
    } catch (err) {
      const errMsg = { role: 'assistant', content: friendlyApiError(err.message) };
      setFollowUps(prev => [...prev, errMsg]);
    } finally {
      setIsSendingFollowUp(false);
    }
  }

  function handleSelectSession(id) {
    const session = sessions.find(s => s.id === id);
    if (!session) return;

    // Restore state from session
    setImageFile(null);
    setImagePreviewUrl(session.imagePreviewUrl);
    setBase64Image(session.base64Image);
    setMediaType(session.mediaType);
    setClassNotes(session.classNotes ?? '');
    setPracticeExample(session.practiceExample ?? '');
    setParsedResponse(session.parsedResponse);
    setRawResponse(session.rawResponse);
    setAlternatives(session.alternatives ?? []);
    setFollowUps(session.followUpMessages ?? []);
    setAnalysisError(null);
    setAltError(null);
    setActiveSessionId(id);
  }

  const limitReached = analysesRemaining === 0;
  const hasResult = !!parsedResponse;
  const classNotesUsed = !!(classNotes.trim() || practiceExample.trim());

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <NavBar
        analysesRemaining={analysesRemaining}
        user={user}
        onLogout={signOut}
        onNewProblem={resetWorkspace}
        onToggleSidebar={() => setSidebarOpen(o => !o)}
      />

      <div className="flex flex-1 max-w-7xl mx-auto w-full">
        {/* Sidebar */}
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={handleSelectSession}
          mobileOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Main workspace */}
        <main className="flex-1 min-w-0 px-4 py-6 lg:px-8 max-w-3xl mx-auto w-full">
          {/* State 2 / 7: No image — show upload zone */}
          {!imagePreviewUrl && !hasResult && (
            <UploadZone onFileSelected={handleFileSelected} limitReached={limitReached} />
          )}

          {/* Upload/file error */}
          {analysisError && !imagePreviewUrl && !hasResult && (
            <div className="mt-4">
              <ErrorMessage message={analysisError} onRetry={() => setAnalysisError(null)} />
            </div>
          )}

          {/* State 3: Image selected, not yet analyzed */}
          {imagePreviewUrl && !isAnalyzing && !hasResult && (
            <div className="space-y-4">
              <ImagePreview
                imageUrl={imagePreviewUrl}
                altText="Uploaded math problem"
                onChangePhoto={resetWorkspace}
              />
              <ClassNotesInput
                classNotes={classNotes}
                setClassNotes={setClassNotes}
                practiceExample={practiceExample}
                setPracticeExample={setPracticeExample}
              />
              {analysisError && (
                <ErrorMessage message={analysisError} onRetry={() => setAnalysisError(null)} />
              )}
              <button
                onClick={handleAnalyze}
                disabled={!base64Image}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition focus-ring disabled:opacity-50"
              >
                Analyze Problem
              </button>
            </div>
          )}

          {/* State 4: Analyzing */}
          {isAnalyzing && (
            <div className="space-y-4">
              {imagePreviewUrl && (
                <ImagePreview
                  imageUrl={imagePreviewUrl}
                  altText="Uploaded math problem"
                  onChangePhoto={() => {}}
                />
              )}
              <LoadingSpinner />
            </div>
          )}

          {/* State 5/6: Results */}
          {hasResult && !isAnalyzing && (
            <div className="space-y-6">
              {/* Image thumbnail at top */}
              {imagePreviewUrl && (
                <ImagePreview
                  imageUrl={imagePreviewUrl}
                  altText={parsedResponse?.PROBLEM_IDENTIFIED || 'Math problem'}
                  onChangePhoto={resetWorkspace}
                />
              )}

              {analysisError && (
                <ErrorMessage message={analysisError} onRetry={() => setAnalysisError(null)} />
              )}

              <AnalysisResult parsedResponse={parsedResponse} classNotesUsed={classNotesUsed} />

              <AlternativeMethod
                alternatives={alternatives}
                onGetAlternative={handleGetAlternative}
                isLoading={isGettingAlt}
                altError={altError}
              />

              <FollowUpChat
                messages={followUps}
                onSendFollowUp={handleSendFollowUp}
                isLoading={isSendingFollowUp}
              />

              {/* "Try another problem" at bottom on mobile */}
              <button
                onClick={resetWorkspace}
                className="w-full py-2.5 border border-gray-300 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-100 transition focus-ring sm:hidden"
              >
                Try another problem
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
