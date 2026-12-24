// FR-26, FR-37 to FR-40, FR-44, FR-45, D5-10.
import { act, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { createDeferred } from '../test-mocks/deferred.ts';
import { apiError, BASE_URL } from '../test-mocks/handlers.ts';
import { renderWithStore } from '../test-mocks/render.tsx';
import { server, startMockServer } from '../test-mocks/server.ts';
import { useReviewSaveStatus } from './useReviewSaveStatus.ts';
import { useReviewSubmission } from './useReviewSubmission.ts';
import { useVolumeDraft } from './useVolumeDraft.ts';

const mock = startMockServer();
const reviewUrl = `${BASE_URL}/api/volumes/:id/review`;
const saves = () => mock.requests().filter((r) => r.method === 'POST');

function renderReview() {
  return renderWithStore(() => ({
    first: useReviewSubmission('vol-0001'),
    second: useReviewSubmission('vol-0002'),
    status: useReviewSaveStatus(),
    firstDraft: useVolumeDraft('vol-0001'),
    secondDraft: useVolumeDraft('vol-0002'),
  }));
}

describe('review submission', () => {
  it('keeps the drafts of volumes apart', () => {
    const { result } = renderReview();
    act(() => result.current.firstDraft.setDraft('one'));
    expect(result.current.firstDraft.draft).toBe('one');
    expect(result.current.secondDraft.draft).toBe('');
  });

  it('is saving for its volume only and ignores every further submit', async () => {
    mock.mockApi();
    const response = createDeferred();
    server.use(http.post(reviewUrl, async () => void (await response.promise)));
    const { result } = renderReview();
    expect(result.current.status).toEqual({ isSaving: false, savingVolumeId: null });

    act(() => {
      result.current.first.submit('note');
      result.current.first.submit('note');
    });
    await waitFor(() => expect(result.current.status.isSaving).toBe(true));
    act(() => {
      result.current.first.submit('note');
      result.current.second.submit('other');
    });
    expect(result.current.status.savingVolumeId).toBe('vol-0001');
    expect(result.current.first.isSaving).toBe(true);
    expect(result.current.second.isSaving).toBe(false);

    response.resolve();
    await waitFor(() => expect(result.current.status.isSaving).toBe(false));
    expect(result.current.status.savingVolumeId).toBeNull();
    expect(saves()).toHaveLength(1);
  });

  it('clears the draft of the saved volume only', async () => {
    mock.mockApi();
    const { result } = renderReview();
    act(() => {
      result.current.firstDraft.setDraft('one');
      result.current.secondDraft.setDraft('two');
    });
    act(() => result.current.first.submit('one'));
    await waitFor(() => expect(result.current.firstDraft.draft).toBe(''));
    expect(result.current.secondDraft.draft).toBe('two');
    expect(result.current.first.error).toBeNull();
  });

  it('keeps the draft after a failure, shows the server message and allows a retry', async () => {
    mock.mockApi();
    server.use(
      http.post(reviewUrl, () => apiError(500, 'SERVER_ERROR', 'Save failed.'), { once: true }),
    );
    const { result } = renderReview();
    act(() => result.current.firstDraft.setDraft('one'));
    act(() => result.current.first.submit('one'));
    await waitFor(() => expect(result.current.first.error?.message).toBe('Save failed.'));
    expect(result.current.firstDraft.draft).toBe('one');
    expect(result.current.second.error).toBeNull();
    expect(result.current.status.isSaving).toBe(false);

    act(() => result.current.first.submit('one'));
    await waitFor(() => expect(result.current.firstDraft.draft).toBe(''));
    expect(result.current.first.error).toBeNull();
  });

  it('passes on the rejection of an invalid note', async () => {
    mock.mockApi();
    const { result } = renderReview();
    act(() => result.current.first.submit('   '));
    await waitFor(() => expect(result.current.first.error?.code).toBe('INVALID_NOTE'));
  });
});
