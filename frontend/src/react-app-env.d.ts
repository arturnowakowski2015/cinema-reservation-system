/// <reference types="react-scripts" />
/// <reference types="node" />

declare module "*.css";
declare module "*.svg";
declare module "*.png";
declare module "*.jpg";

declare namespace NodeJS {
  interface ProcessEnv {
    REACT_APP_API_URL?: string;
    REACT_APP_BACKEND_URL?: string;
    NODE_ENV: "development" | "production" | "test";
  }
}
