import NewProjectForm from "@/components/NewProjectForm";

export default function NewProjectPage() {
  return (
    <>
      <h1>New project</h1>
      <p className="muted">Upload a single self-contained HTML design. You will get a share link once it is created.</p>
      <NewProjectForm />
    </>
  );
}
