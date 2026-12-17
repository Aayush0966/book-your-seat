'use server'
import { fetchMoviesByStatus, getAllShows, getAllShowsWithMovies, fetchBookings as getFetchBookings, fetchMovies as getFetchMovies } from "@/database/shows/queries";
import { fetchAllUsers } from "@/database/user/queries";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";

// Server actions are callable by anyone who has the page's bundle, so each
// one checks for an admin session itself rather than trusting the caller.
const isAdmin = async () => (await getAuthenticatedAdmin())?.role === "ADMIN";


export const fetchMovies = async () => {
    if (!(await isAdmin())) return null;
    const movies = await getFetchMovies();
    return movies ? movies : null;
}

export const fetchBookings = async () => {
    if (!(await isAdmin())) return null;
    const bookings = await getFetchBookings();
    return bookings ?? null;
}

export const fetchUpcomingMovies = async () => {
    if (!(await isAdmin())) return null;
    const movies = await fetchMoviesByStatus('UPCOMING');
    return movies ?? null;
}

export const fetchUsers = async () => {
    if (!(await isAdmin())) return null;
    const users = await fetchAllUsers();
    return users ?? null;
}

export const fetchShows = async () => {
    if (!(await isAdmin())) return null;
    const shows = await getAllShowsWithMovies();
    return shows ?? null;
}

