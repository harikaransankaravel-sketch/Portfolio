"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { ArrowDarkIcon, ArrowLightIcon } from "@/components/Icons";
import { LazyVideo } from "@/components/LazyVideo";
import { CONTACT_SOCIALS, SITE_CONFIG, SOCIAL_LINKS } from "@/data/portfolio";

interface ContactProps {
  reelTitle: string;
  reelVideoSrc: string;
  reelPosterSrc: string;
  reelHasVideo: boolean;
}

type FieldName = "name" | "email" | "message";

export function Contact({
  reelTitle,
  reelVideoSrc,
  reelPosterSrc,
  reelHasVideo,
}: ContactProps) {
  const [invalidFields, setInvalidFields] = useState<Set<FieldName>>(new Set());
  const [status, setStatus] = useState("");

  const clearFieldError = (field: FieldName) => {
    setInvalidFields((prev) => {
      if (!prev.has(field)) return prev;
      const next = new Set(prev);
      next.delete(field);
      return next;
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fields: FieldName[] = ["name", "email", "message"];
    const nextInvalid = new Set<FieldName>();
    let firstInvalidEl: HTMLInputElement | HTMLTextAreaElement | null = null;

    for (const fieldName of fields) {
      const el = form.elements.namedItem(fieldName) as
        | HTMLInputElement
        | HTMLTextAreaElement
        | null;
      if (!el) continue;
      const isValid = el.checkValidity() && el.value.trim() !== "";
      if (!isValid) {
        nextInvalid.add(fieldName);
        if (!firstInvalidEl) firstInvalidEl = el;
      }
    }

    setInvalidFields(nextInvalid);

    if (firstInvalidEl) {
      setStatus("Please fill in your name, a valid email and a message.");
      firstInvalidEl.focus();
      return;
    }

    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();

    const subject = encodeURIComponent(`Project enquiry from ${name}`);
    const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
    window.location.href = `mailto:${SITE_CONFIG.contactEmail}?subject=${subject}&body=${body}`;
    setStatus("Opening your email app…");
  };

  return (
    <footer className="contact" id="contact">
      <div className="contact__head">
        <p className="label contact__eyebrow">(Contact)</p>
        <h2 className="contact__title">
          Let&rsquo;s work
          <br />
          together
        </h2>
      </div>

      <div className="contact__body">
        <div className="contact__aside">
          <div className="contact__direct">
            <p className="contact__copy">
              If you prefer to skip the forms you can book a call directly through email.
            </p>
            <a className="arrow-link" href={`mailto:${SITE_CONFIG.contactEmail}`}>
              <span>Email me</span>
              <span className="arrow-link__icon" aria-hidden="true">
                <ArrowDarkIcon />
                <ArrowDarkIcon />
              </span>
            </a>
          </div>

          <div className="contact__extra">
            <p className="contact__quote">{SITE_CONFIG.contactQuote}</p>
            <div className="contact__reel">
              <LazyVideo
                src={reelVideoSrc}
                posterSrc={reelPosterSrc}
                alt={reelTitle}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 360px, 24vw"
                hasVideo={reelHasVideo}
                autoPlayOnView
                alwaysMuted
              />
              {/* The whole reel opens the YouTube channel; the sound button stays above this link */}
              <a
                className="contact__reel-link"
                href={SOCIAL_LINKS.youtube.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Watch more on YouTube — ${reelTitle}`}
              />
            </div>
            <Image
              className="contact__doodle"
              src="/assets/images/arrow-doodle.webp"
              width={55}
              height={55}
              alt=""
              aria-hidden="true"
              loading="lazy"
            />
          </div>
        </div>

        <form className="contact__form" onSubmit={handleSubmit} noValidate>
          <label className={`field${invalidFields.has("name") ? " is-invalid" : ""}`}>
            <span className="label">(Name)</span>
            <input
              type="text"
              name="name"
              placeholder="John Doe"
              autoComplete="name"
              required
              onInput={() => clearFieldError("name")}
            />
          </label>
          <label className={`field${invalidFields.has("email") ? " is-invalid" : ""}`}>
            <span className="label">(Email)</span>
            <input
              type="email"
              name="email"
              placeholder="email@hello.com"
              autoComplete="email"
              required
              onInput={() => clearFieldError("email")}
            />
          </label>
          <label
            className={`field field--area${invalidFields.has("message") ? " is-invalid" : ""}`}
          >
            <span className="label">(Message)</span>
            <textarea
              name="message"
              placeholder="This is my message..."
              required
              onInput={() => clearFieldError("message")}
            />
          </label>
          <div className="contact__submit">
            <button type="submit" className="submit-btn">
              <span className="arrow-link arrow-link--light">
                <span>Submit</span>
                <span className="arrow-link__icon" aria-hidden="true">
                  <ArrowLightIcon />
                  <ArrowLightIcon />
                </span>
              </span>
            </button>
          </div>
          <p className="contact__status" role="status" aria-live="polite">
            {status}
          </p>
        </form>
      </div>

      <nav className="contact__social" aria-label="Social">
        {CONTACT_SOCIALS.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </footer>
  );
}
