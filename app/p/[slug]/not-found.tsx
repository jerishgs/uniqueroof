import Unavailable from "@/components/Unavailable";

// Shown (with HTTP 404) when the viewer calls notFound(): invalid, deleted or deactivated projects.
export default function ProjectNotFound() {
  return (
    <Unavailable
      title="Project Unavailable"
      body="The project you're looking for may have been removed, the link may be incorrect, or the project is no longer available."
    />
  );
}
