import { Button } from '../../ui/index.ts';

interface SaveReviewButtonProps {
  isSaving: boolean;
  disabled: boolean;
  onClick(): void;
}

export function SaveReviewButton({ isSaving, disabled, onClick }: SaveReviewButtonProps) {
  return (
    <Button variant="primary" size="large" loading={isSaving} disabled={disabled} onClick={onClick}>
      Save review
    </Button>
  );
}
