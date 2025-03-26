"use server"

import OpenAI from "openai"

export async function chatWithOpenAI(message: string) {
    const openai = new OpenAI();

    const completion = await openai.chat.completions.create({
        messages: [
            { role: "system", content: "You are a helpful assistant."},
            { role: "user", content: message}
        ],
        model: "gpt-4o-mini"
    });

    return completion.choices[0].message; 
}
