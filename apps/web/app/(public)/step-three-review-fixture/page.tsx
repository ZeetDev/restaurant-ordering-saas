"use client";

import { useState } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { DatePicker, DatePickerModal } from "@workspace/ui/components/m3e/date-picker";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@workspace/ui/components/m3e/input-otp";
import { SearchBar, SearchResult, SearchView } from "@workspace/ui/components/m3e/search";
import { TimePickerModal } from "@workspace/ui/components/m3e/time-picker";

export default function Fixture() {
  const [result, setResult] = useState("");
  return (
    <main className="mx-auto grid max-w-lg gap-4 p-4">
      <SearchBar outlined>Search trigger</SearchBar>
      <SearchView outlined aria-label="Search fixture" placeholder="Find menu item">
        <SearchResult onClick={() => setResult("Chosen tea")}>Tea</SearchResult>
      </SearchView>
      <InputOTP maxLength={4} aria-label="Verification code">
        <InputOTPGroup>
          {[0, 1, 2, 3].map((index) => (
            <InputOTPSlot key={index} index={index} />
          ))}
        </InputOTPGroup>
      </InputOTP>
      <DatePicker disabled label="Disabled date field" />
      <DatePickerModal
        defaultView="input"
        trigger={<Button>Open date picker</Button>}
        onConfirm={(date) => setResult(new Intl.DateTimeFormat("en-US").format(date))}
      />
      <TimePickerModal
        value={{ hours: 9, minutes: 30 }}
        trigger={<Button>Open time picker</Button>}
        onConfirm={(time) => setResult(time.hours + ":" + time.minutes)}
      />
      <output>{result}</output>
    </main>
  );
}
