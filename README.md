# qery.ai
Answer anything with AI.


## Local Development Setup
- First, clone the repository from Github using the command:
    ```
    git clone git@github.com:QeryAI/qery.ai.git
    ```
- Install all dependencies:
    ```
    npm i
    # or
    pnpm i
    # or
    yarn
    # or bun install
    ```
- Run the development server:
    ```bash
    npm run dev
    # or
    yarn dev
    # or
    pnpm dev
    # or
    bun dev
    ```
- Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
- You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.


## Learn More
This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.
> Note:
 - This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).
 - This project uses the latest Next.js App router and written with TypeScript and styled with TailwindCSS.
 Command used to bootstrap the project:
   ```
   npx create-next-app@latest qery.ai --typescript --tailwind --eslint --app --src-dir
   ```
 - After running the above command, select `No` when you see the message: `Would you like to customize the default import alias (@/*)? No/Yes`
 - The project also uses Shadcn to create reusable components initialized using the command `npx shadcn@latest init`
- Add basic components using the command like `npx shadcn@latest add button textarea dropdown-menu`.
- Add themes using `next-themes`, icons using `lucide-react`, and `@radix-ui/react-dropdown-menu` that is used in Shadcnd's `dropdown-menu`. The command used was:
  ```bash
  npm install next-themes lucide-react @radix-ui/react-dropdown-menu
  ```
