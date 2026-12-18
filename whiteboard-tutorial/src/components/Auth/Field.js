import React, { useState } from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";
import styles from "./auth.module.css";

// Labelled input with a leading icon and an optional show/hide toggle for passwords.
const Field = ({ label, icon: Icon, type = "text", ...inputProps }) => {
  const [reveal, setReveal] = useState(false);
  const isPassword = type === "password";

  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <span className={styles.inputWrap}>
        {Icon && <Icon className={styles.inputIcon} />}
        <input type={isPassword && reveal ? "text" : type} {...inputProps} />
        {isPassword && (
          <button
            type="button"
            className={styles.reveal}
            onClick={() => setReveal((r) => !r)}
            aria-label={reveal ? "Hide password" : "Show password"}
          >
            {reveal ? <LuEyeOff /> : <LuEye />}
          </button>
        )}
      </span>
    </label>
  );
};

export default Field;
