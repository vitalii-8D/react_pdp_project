# React PDP app

This React app is part of the PDP project.

## Design

Figma file with the design tokens, UI kit and key screens (login, sidebar navigation expanded / collapsed / phone drawer):
[React PDP App – Design](https://www.figma.com/design/ddq5E8LBMADnnzSaDDQEoP)

## Features

- 🚀 Server-side rendering
- ⚡️ Hot Module Replacement (HMR)
- 📦 Asset bundling and optimization
- 🔄 Data loading and mutations
- 🔒 TypeScript by default
- 🎉 TailwindCSS for styling
- 📖 [React Router docs](https://reactrouter.com/)

## Navigation

Signed-in users get a grouped sidebar (Content, Community, Admin) that collapses to an icon rail; below `md` it becomes a drawer opened from the header. Anonymous visitors keep the header-only layout.

- Menu items live in one place: `app/lib/navigation.ts` (add a line there to add a page).
- The collapsed state is stored in an httpOnly `sidebar` cookie (written by the `/sidebar` resource route), so the server renders the right width on first paint.

## Getting Started

### Installation

Install the dependencies:

```bash
npm install
```

### Development

Start the development server with HMR:

```bash
npm run dev
```

Your application will be available at `http://localhost:5173`.

## Building for Production

Create a production build:

```bash
npm run build
```

## Deployment

### Docker Deployment

To build and run using Docker:

```bash
docker build -t my-app .

# Run the container
docker run -p 3000:3000 my-app
```

The containerized application can be deployed to any platform that supports Docker, including:

- AWS ECS
- Google Cloud Run
- Azure Container Apps
- Digital Ocean App Platform
- Fly.io
- Railway

### DIY Deployment

If you're familiar with deploying Node applications, the built-in app server is production-ready.

Make sure to deploy the output of `npm run build`

```
├── package.json
├── package-lock.json (or pnpm-lock.yaml, or bun.lockb)
├── build/
│   ├── client/    # Static assets
│   └── server/    # Server-side code
```

## Styling

This template comes with [Tailwind CSS](https://tailwindcss.com/) already configured for a simple default starting experience. You can use whatever CSS framework you prefer.

---

Built with ❤️ using React Router.
