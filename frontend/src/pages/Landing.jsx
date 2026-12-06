import { CircleCheck } from 'lucide-react';
import { ButtonLink } from '../components/Button';
import Container from '../components/Container';
import CountChip from '../components/CountChip';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { formatNumber } from '../lib/format';

// A real, correct sample: each round's count follows from its instruction.
const SAMPLE = [
  { no: 1, text: '6 sc in magic ring', count: 6 },
  { no: 2, text: 'inc in each st around', count: 12 },
  { no: 3, text: '(sc, inc) x 6', count: 18 },
  { no: 4, text: '(2 sc, inc) x 6', count: 24 },
  { no: 5, text: '(3 sc, inc) x 6', count: 30 },
];
const SAMPLE_TOTAL = SAMPLE.reduce((sum, r) => sum + r.count, 0);

const STEPS = [
  {
    title: 'Describe what you want',
    body: 'Type a few words, like “a small amigurumi ball” or “a beanie for a toddler”. You choose the yarn when you create the project.',
  },
  {
    title: 'Check the stitch counts',
    body: "We compare each round's stated count with what its instructions actually make, and flag any round that doesn't add up.",
  },
  {
    title: 'Plan your yarn',
    body: "See the total stitches, the yards you'll need, how many skeins to buy and what they cost.",
  },
];

export default function Landing() {
  const { isAuthed } = useAuth();
  usePageTitle('Crochet patterns whose stitch counts add up');

  return (
    <>
      <Container className="pt-6 sm:pt-8">
        <section className="rounded-3xl bg-lilac-50 p-6 sm:p-10 lg:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
            <div>
              <h1 className="text-4xl font-extrabold leading-[1.1] sm:text-5xl">
                Crochet patterns whose stitch counts add up.
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink/80">
                Describe what you want to make. StitchCraft AI drafts the rounds, checks every stitch count and tells
                you how much yarn to buy.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {isAuthed ? (
                  <ButtonLink to="/projects" size="lg">
                    Go to your projects
                  </ButtonLink>
                ) : (
                  <>
                    <ButtonLink to="/register" size="lg">
                      Start a project
                    </ButtonLink>
                    <ButtonLink to="/login" variant="outline" size="lg">
                      Sign in
                    </ButtonLink>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-surface p-5 sm:p-6" aria-label="Sample pattern">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold">Small amigurumi ball</h2>
                <span className="rounded-full bg-lilac-200 px-2.5 py-0.5 text-xs font-bold">Sample pattern</span>
              </div>

              <ol className="mt-4 space-y-2.5">
                {SAMPLE.map((r) => (
                  <li
                    key={r.no}
                    className="flex items-start gap-3 rounded-xl border border-moss-200 bg-moss-100 px-3.5 py-3"
                  >
                    <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-moss-600" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">Round {r.no}</span>
                        <CountChip count={r.count} />
                      </p>
                      <p className="mt-0.5 text-sm text-ink/80">{r.text}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <p className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-full bg-moss-100 px-2.5 py-0.5 text-xs font-bold text-moss-600">
                  All 5 rounds add up
                </span>
                <span className="font-mono text-xs font-semibold text-ink/80">
                  {formatNumber(SAMPLE_TOTAL)} stitches in total
                </span>
              </p>
            </div>
          </div>
        </section>
      </Container>

      <Container className="py-14 sm:py-16">
        <h2 className="text-3xl font-extrabold sm:text-4xl">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-surface p-6">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full bg-lilac-100 text-lg font-extrabold"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-ink/80">{s.body}</p>
            </li>
          ))}
        </ol>
      </Container>

      <Container>
        <div className="on-dark flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink px-6 py-10 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">Ready to start your first project?</h2>
            <p className="mt-2 max-w-md text-white/80">
              Short tutorials cover the magic ring, increases, decreases and more, so you can learn as you go.
            </p>
          </div>
          <ButtonLink to={isAuthed ? '/projects' : '/register'} variant="accent" size="lg">
            {isAuthed ? 'Go to your projects' : 'Create an account'}
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
