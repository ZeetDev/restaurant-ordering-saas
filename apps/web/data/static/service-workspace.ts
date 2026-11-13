export type WorkspaceView = "combined" | "dedicated";

export const serviceWorkspaceViews: {
  id: WorkspaceView;
  label: string;
  description: string;
}[] = [
  {
    id: "combined",
    label: "Combined service",
    description: "Handle your assigned service tasks together in one workspace.",
  },
  {
    id: "dedicated",
    label: "Separate role panels",
    description: "Focus on one responsibility at a time, with dedicated team screens.",
  },
];
