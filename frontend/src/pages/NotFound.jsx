import { ButtonLink } from '../components/Button';
import Container from '../components/Container';
import usePageTitle from '../hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <Container className="py-24 text-center">
      <h1 className="text-4xl font-semibold">We can't find that page</h1>
      <p className="mx-auto mt-3 max-w-md text-ink/80">The link may be out of date, or the page may have been removed.</p>
      <div className="mt-8 flex justify-center gap-3">
        <ButtonLink to="/projects">Go to your projects</ButtonLink>
        <ButtonLink to="/" variant="outline">
          Back to the home page
        </ButtonLink>
      </div>
    </Container>
  );
}
