"use client";

import type { ComponentProps } from "react";

import { Textarea as M3Textarea } from "./m3e/textarea";

type TextareaProps = ComponentProps<typeof M3Textarea>;
const Textarea = M3Textarea;
export { Textarea, type TextareaProps };
