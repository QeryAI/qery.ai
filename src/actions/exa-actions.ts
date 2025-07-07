"use server"

import Exa from "exa-js";


export async function searchExa(query: string) {
    const exa = new Exa(process.env.EXA_API_KEY);

    const result = await exa.searchAndContents(query, {
        type: "neural",
        useAutoprompt: true,
        numResults: 10,
        text: true
    });

    return result;
}
