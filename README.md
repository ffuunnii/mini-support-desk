<p align="center">
  <img src="./public/favicon.svg" alt="Support Desk Logo" width="80" height="80" />
</p>

# Project Documentation: Mini Support Desk

This document provides a comprehensive overview of the technical stack, architecture, and maintenance strategies for the Mini Support Desk application.

The Mini Support Desk is a high-performance React 19 application built to satisfy a rigorous technical assessment for professional frontend engineering. Architected with TypeScript and Vite, the app serves as a robust interface for a ticket management system, emphasizing strict data integrity and superior user experience. It features a sophisticated URL-driven state management system for the ticket list, ensuring that all filters, pagination, and sorting are persistent and shareable. By integrating React Query for server-side state and Axios for centralized API communication (including ETag-based concurrency control), the application achieves a production-ready standard for data synchronization and error handling.

---

## Environment & Setup

### Requirements

- **Node.js**: `22.20.0` (LTS)
- **npm**: `11.6.2`
- **React**: `19.2.0` (utilizing the new React Compiler)
- **Vite**: `6.x`
- **Shadcn UI**: `3.7.0` (Tailwind v4 based)

### Setup Instructions

1.  **Install Dependencies**:
    ```bash
    npm install
    ```
2.  **Environment Variables**:
    Create a `.env` file in the root:
    ```env
    VITE_API_BASE_URL=http://localhost:8080
    VITE_API_TOKEN=dev-token
    VITE_HEALTH_CHECK_INTERVAL=30000
    VITE_STALE_TIME_MS=60000
    VITE_TICKETLIST_PAGE_SIZE=10
    VITE_TICKETLIST_SEARCH_DEBOUNCE_MS=400
    ```
3.  **Run Development Server**:
    ```bash
    npm run dev
    ```
4.  **Build for Production**:
    ```bash
    npm run build
    ```

---

## Project Structure

The project follows a feature-based modular structure designed for scalability and clear separation of concerns:

- **`./api`**: Centralized communication layer containing the Axios `client.ts` and TypeScript `types.ts`.
- **`./components`**: Shared UI logic. Includes complex global components like `ErrorBoundary`, `Navigation`, and the `ApiHealthIndicator`, alongside the `ui/` directory containing **Shadcn** primitives.
- **`./hooks`**: Custom React hooks for data fetching (`useTickets`) and global side-effects (`useApiHealth`).
- **`./pages`**: High-level route components representing the main views: List, Detail, and Creation.
- **`./store`**: Global state management powered by **Signals**.
- **`./cypress`**: Basic End-to-End testing suite covering critical user flows and error resilience.
- **`./lib`**: Tailwind CSS class merging helper

---

## Architecture Explanation

The application follows a **Modular Layered Architecture**:

- **State Management (Hybrid)**:
- **Server State**: Handled by **React Query**, managing caching, revalidation, and loading states for API data. This reduces the need for complex `useEffect` hooks and ensures data stays fresh based on `VITE_STALE_TIME_MS`.
- **Local UI State**: Handled by **Signals** (Preact Signals) for high-performance, reactive global state (like `ticketDraftSignal`) and standard React `useState` for local component-level UI state.
- **Validation Layer**: Uses **Zod** schemas for both form input validation (integrated with React Hook Form) and API response parsing. This ensures the frontend never processes malformed data.
- **UI Layer**: Built with **Tailwind CSS v4** and **Shadcn UI**. We use a "Copy-and-Paste" component model which allows us to customize the raw source code of UI primitives to fit our specific needs.
- **API Client**: A centralized **Axios** instance with interceptors for error handling and automatic header injection, specifically handling **ETags** for concurrency control.

---

## Bottlenecks & Stack Analysis

### React Query & Server State

By using React Query, we eliminate the "boilerplate" of manual fetching and loading states. However, the primary bottleneck is **cache management**. If `staleTime` is not tuned correctly, agents might see outdated ticket statuses. The stack relies heavily on the `VITE_STALE_TIME_MS` variable to balance server load versus data accuracy.

### Shadcn UI & Tailwind v4

The transition to Tailwind v4 simplifies our CSS architecture by using CSS variables instead of a heavy JavaScript config file. The "bottleneck" here is **maintenance overhead**; since Shadcn components are living in our source folder, we are responsible for manually updating them if the underlying library (like Radix UI) has a security update or a major feature release.

### Zod & Type Safety

Zod is our single source of truth. While it provides incredible developer confidence and prevents runtime crashes, it does add a slight **bundle size overhead**. Additionally, complex schemas can sometimes become hard to read, requiring a disciplined approach to breaking schemas into smaller, reusable pieces.

### Signals vs. React State

Using Signals allows us to update the UI without re-rendering large parts of the component tree, which is a significant performance boost for real-time dashboards. The trade-off is **architectural complexity**; developers must be careful not to mix Signals and standard state in a way that makes the data flow difficult to trace during debugging.

---

## CI/CD & Cloud Deployment

### Deployment Strategy

1.  **Build**: The app is compiled into static assets (HTML/JS/CSS) via Vite.
2.  **Hosting**: Assets are served via a Content Delivery Network (CDN) like **Vercel**, **Netlify**, or **AWS S3 + CloudFront**.

### CI/CD Pipeline (GitHub Actions)

- **Lint/Type Check**: Automated runs of `npm run lint` and `tsc` to ensure code quality before merging.
- **Test**: Execution of Vitest or Cypress tests to verify critical user paths (like ticket filtering).
- **Deploy**: Automatic production deployments triggered by merges to the `main` branch.

---

## Maintenance & Optimization

### What to Optimize

- **Asset Compression**: Implement **Brotli** compression on the CDN level to reduce load times for mobile users.
- **Code Splitting**: Utilize `React.lazy()` for route-level splitting to ensure users only download the code for the page they are currently visiting.
- **Concurrency**: Expand the use of `If-Match` headers (Optimistic Locking) to all PATCH/POST requests to prevent "Lost Updates" in a multi-agent environment.

### Maintenance Strategy

- **Versioning**: Perform monthly `npm outdated` checks. With **React 19**, the compiler automates most memoization, but we must ensure third-party hooks are compatible with the new concurrent rendering patterns.
- **Health Checks**: The `VITE_HEALTH_CHECK_INTERVAL` ensures the client remains aware of the backend status, helping agents know immediately if they've lost their connection.

---

### Bonus Features & Technical Enhancements

This implementation goes beyond the base requirements by incorporating several high-value "nice-to-have" features that elevate the overall stability and polish of the app. Performance is optimized using Signals for reactive global state, such as ticket drafts, which bypasses expensive React re-renders. The UI is fully responsive, featuring a mobile-optimized menu and a flexible layout that gracefully handles long content through truncated titles and clamped text. To ensure a smooth user journey, the app utilizes Skeleton loaders to prevent layout shift during data fetching, Toast notifications for immediate action feedback, and custom Error Boundary and Not Found pages to handle edge cases gracefully. Finally, the codebase is reinforced with automated tests to verify critical logic and component rendering, ensuring long-term maintainability.

---

### Possible Future Improvements

- **Real-time Updates**: Integrate WebSockets (Socket.io) or SSE (Server-Sent Events) to push ticket updates directly to the agent's screen without a page refresh.
- **Optimistic UI**: Use React Query's `onMutate` to reflect status changes or comments instantly in the UI while the server request is still in flight.
- **Role-Based Access (RBAC)**: Implement specific views and permissions for "Admin" vs "Support Agent" roles to increase security and focus.
- **Prefetching**: Utilize React Query's `prefetchQuery` on hover for table rows to eliminate perceived loading times when navigating to details.
- **Pagination for Comments**: Implement server-side pagination or "load more" functionality for the comments section to maintain performance in long-running tickets.
- **OpenAPI Code Generation**: Automate the creation of TypeScript models and API hooks using `openapi-generator` to ensure the frontend stays in sync with the backend contract.
- **Accessibility (a11y)**: Conduct a full ARIA audit to meet WCAG 2.1 Level AA standards for screen reader and keyboard-only users.

---

_Created for the Mini Support Desk Project - 2026_
