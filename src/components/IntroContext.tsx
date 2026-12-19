'use client';
import { createContext, useContext } from 'react';

/** `ready` flips to true once the preloader has revealed the page (or was skipped). */
export const IntroContext = createContext({ ready: true });
export const useIntro = () => useContext(IntroContext);
