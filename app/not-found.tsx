import Unavailable from "@/components/Unavailable";

export default function NotFound() {
  return (
    <Unavailable
      title="Page not found"
      body="The page you're looking for doesn't exist, or the link may be incorrect."
    />
  );
}
