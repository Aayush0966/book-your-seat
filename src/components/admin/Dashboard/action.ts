'use server'
import { fetchMoviesByStatus, getAllShowsWithMovies, fetchBookings as getFetchBookings, fetchMovies as getFetchMovies } from "@/database/shows/queries";
import { getAuthenticatedAdmin } from '@/lib/adminAuth';
import { fetchAllUsers } from "@/database/user/queries";


export const fetchMovies = async () => {
    if (!await getAuthenticatedAdmin()) return null;
    const movies = await getFetchMovies();
    return movies ? movies : null;
}

export const fetchBookings = async () => {
    if (!await getAuthenticatedAdmin()) return null;
    const bookings = await getFetchBookings();
    return bookings ?? null;
}

export const fetchUpcomingMovies = async () => {
    if (!await getAuthenticatedAdmin()) return null;
    const movies = await fetchMoviesByStatus('UPCOMING');
    return movies ?? null;
}

export const fetchUsers = async () => {
    if (!await getAuthenticatedAdmin()) return null;
    const users = await fetchAllUsers();
    return users ?? null;
}

export const fetchShows = async () => {
    if (!await getAuthenticatedAdmin()) return null;
    const shows = await getAllShowsWithMovies();
    return shows ?? null;
}

