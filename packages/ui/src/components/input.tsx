"use client";

import type { ComponentProps } from "react";

import { Input as M3Input } from "./m3e/input";

type InputProps = ComponentProps<typeof M3Input>;
const Input = M3Input;
export { Input, type InputProps };
