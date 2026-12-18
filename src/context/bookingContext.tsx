'use client'
import { MovieWithShows, Show } from "@/types/movie";
import { useContext, createContext, useState, useEffect, useCallback, useRef } from "react";

// The booking flow (showtime → seats → payment) runs on one page, /show/[id].
// Two things used to throw a booking away:
//   - Back: steps weren't in the browser history, so Back left the page.
//   - Signing in mid-booking: the selection only lived in memory.
// Each step now gets a history entry (?step=seats, ?step=payment), and the
// selection is kept in sessionStorage so it survives the trip to /auth.

type Step = "DateBook" | "SeatBook" | "Payment";

interface BookingContextType {
    step: Step;
    setStep: (step: Step) => void;
    format: string | null;
    setFormat: (format: string) => void;
    selectedShow?: Show;
    setSelectedShow: (show: Show | undefined) => void;
    selectedSeats: string[];
    setSelectedSeats: (seats: string[]) => void;
    selectedDate: Date | null;
    setSelectedDate: (date: Date | null) => void;
    /** Restore a saved selection for this movie (or start fresh) and pick the step from the URL. */
    startBooking: (movie: MovieWithShows) => void;
    /** Write the selection now (e.g. right before leaving the page to sign in). */
    saveDraft: (overrides?: Partial<Draft>) => void;
    clearDraft: () => void;
    ready: boolean;
}

interface Draft {
    movieId: number;
    format: string | null;
    date: number | null;
    showId: number | null;
    showTime: number | null;
    seats: string[];
    savedAt: number;
}

const DRAFT_KEY = "bys:booking-draft";
const DRAFT_TTL_MS = 30 * 60 * 1000;
const STEP_PARAM: Record<Step, string | null> = { DateBook: null, SeatBook: "seats", Payment: "payment" };

const stepFromUrl = (): Step => {
    const p = new URLSearchParams(window.location.search).get("step");
    return p === "seats" ? "SeatBook" : p === "payment" ? "Payment" : "DateBook";
};

const urlFor = (step: Step) => {
    const url = new URL(window.location.href);
    const param = STEP_PARAM[step];
    if (param) url.searchParams.set("step", param);
    else url.searchParams.delete("step");
    return url.pathname + url.search + url.hash;
};

const readDraft = (): Draft | null => {
    try {
        const raw = sessionStorage.getItem(DRAFT_KEY);
        if (!raw) return null;
        const draft = JSON.parse(raw) as Draft;
        return Date.now() - draft.savedAt < DRAFT_TTL_MS ? draft : null;
    } catch {
        return null;
    }
};

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const useBooking = () => {
    const context = useContext(BookingContext);
    if (!context) {
        throw new Error("useBooking must be used within a BookingProvider");
    }
    return context;
};

interface BookingProviderProps {
    children: React.ReactNode;
}

export const BookingProvider: React.FC<BookingProviderProps> = ({ children }) => {
    const [step, setStepState] = useState<Step>("DateBook");
    const [movieId, setMovieId] = useState<number | null>(null);
    const [format, setFormat] = useState<string | null>(null);
    const [selectedShow, setSelectedShow] = useState<Show>();
    const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [ready, setReady] = useState(false);
    const stepRef = useRef(step);

    // Latest values, for saveDraft calls made from event handlers.
    const latest = useRef({ movieId, format, selectedShow, selectedSeats, selectedDate });

    // Keep the refs in step after every commit. Declared before the draft
    // effect below so saveDraft there reads the values from this render.
    useEffect(() => {
        stepRef.current = step;
        latest.current = { movieId, format, selectedShow, selectedSeats, selectedDate };
    });

    const saveDraft = useCallback((overrides: Partial<Draft> = {}) => {
        const s = latest.current;
        if (!s.movieId && !overrides.movieId) return;
        const draft: Draft = {
            movieId: s.movieId!,
            format: s.format,
            date: s.selectedDate ? Math.floor(s.selectedDate.getTime() / 1000) : null,
            showId: s.selectedShow?.id ?? null,
            showTime: s.selectedShow?.showTime ?? null,
            seats: s.selectedSeats,
            savedAt: Date.now(),
            ...overrides,
        };
        try {
            sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        } catch {
            // Private mode or storage full: the booking still works, it just won't survive a reload.
        }
    }, []);

    const clearDraft = useCallback(() => {
        try {
            sessionStorage.removeItem(DRAFT_KEY);
        } catch {
            // ignore
        }
    }, []);

    // Keep the saved draft in step with every change.
    useEffect(() => {
        if (ready) saveDraft();
    }, [ready, format, selectedShow, selectedSeats, selectedDate, saveDraft]);

    const setStep = useCallback((next: Step) => {
        if (stepRef.current === next) return;
        stepRef.current = next;
        window.history.pushState({ bookingStep: next }, "", urlFor(next));
        setStepState(next);
    }, []);

    // Browser Back/Forward move between steps instead of leaving the page.
    useEffect(() => {
        const onPop = () => setStepState(stepFromUrl());
        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
    }, []);

    const startBooking = useCallback((movie: MovieWithShows) => {
        const draft = readDraft();
        let show: Show | undefined;
        let seats: string[] = [];
        if (draft && draft.movieId === movie.id) {
            setFormat(draft.format);
            setSelectedDate(draft.date ? new Date(draft.date * 1000) : null);
            const found = movie.shows.find((s) => s.id === draft.showId);
            // Only restore a showtime that hasn't started yet.
            if (found && draft.showTime && draft.showTime * 1000 > Date.now()) {
                show = { ...found, showTime: draft.showTime };
                seats = draft.seats ?? [];
            }
        } else {
            setFormat(null);
            setSelectedDate(null);
        }
        setSelectedShow(show);
        setSelectedSeats(seats);
        setMovieId(movie.id ?? null);

        // Open the step in the URL, as long as what it needs is there.
        let initial = stepFromUrl();
        if (initial !== "DateBook" && !show) initial = "DateBook";
        if (initial === "Payment" && !seats.length) initial = "SeatBook";
        // Landing mid-flow (back from signing in, or a reload): rebuild the
        // earlier steps in history so Back walks through them instead of
        // returning to the sign-in page.
        const order: Step[] = ["DateBook", "SeatBook", "Payment"];
        order.slice(0, order.indexOf(initial) + 1).forEach((st, i) => {
            if (i === 0) window.history.replaceState({ bookingStep: st }, "", urlFor(st));
            else window.history.pushState({ bookingStep: st }, "", urlFor(st));
        });
        stepRef.current = initial;
        setStepState(initial);
        setReady(true);
    }, []);

    return (
        <BookingContext.Provider
            value={{
                step,
                setStep,
                format,
                setFormat,
                selectedDate,
                setSelectedDate,
                setSelectedSeats,
                selectedSeats,
                selectedShow,
                setSelectedShow,
                startBooking,
                saveDraft,
                clearDraft,
                ready,
            }}
        >
            {children}
        </BookingContext.Provider>
    );
};
