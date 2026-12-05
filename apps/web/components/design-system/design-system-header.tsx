import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

export function DesignSystemHeader({
  title = "Design system",
  description = "Material 3 Expressive for every restaurant workspace.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <header className="flex min-w-0 items-start gap-4">
      <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary-container text-on-primary-container">
        <Icon name="widgets" size={28} />
      </div>
      <div className="grid min-w-0 gap-2">
        <Typography as="h1" variant="H1">
          {title}
        </Typography>
        <Typography tone="muted" variant="B2">
          {description}
        </Typography>
      </div>
    </header>
  );
}
