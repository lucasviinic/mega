<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/mega-dark.svg">
    <img src=".github/assets/mega-light.svg" alt="MEGA" width="360">
  </picture>
</p>

<p align="center">
  <a href="https://megarand.com.br"><strong>megarand.com.br</strong></a>
</p>

Gerador de jogos da **Mega-Sena** usando **números aleatórios verdadeiros** — não os pseudoaleatórios que a maioria dos programas produz, mas números nascidos do **ruído atmosférico** captado por rádios, via [random.org](https://www.random.org/).

O projeto nasceu como um pequeno CLI em Python e agora ganhou uma **interface web** escura e sóbria, em que cada número é sorteado por rodinhas de um cadeado de mala. É leve, responsivo (funciona bem no celular) e pronto para hospedar na Vercel.

---

## ✨ A interface web

- 🌌 **Visual escuro e silencioso**, com estrelas esparsas e uma poeira cósmica pairando de leve
- 🔒 **Catraca**: as rodinhas giram e travam uma a uma, da dezena para a unidade
- 📱 **Responsivo**, pensado primeiro para o celular
- 📋 **Copiar** os jogos e **histórico** da sessão
- ⚛️ **Fonte transparente**: o resultado mostra se veio do ruído atmosférico (random.org) ou do fallback criptográfico seguro
- ♿ Respeita `prefers-reduced-motion`

### Rodando localmente

Requer **Node 18+**.

```bash
npm install
npm run dev      # ambiente de desenvolvimento em http://localhost:5173
```

Outros comandos úteis:

```bash
npm test         # testes unitários (Vitest)
npm run build    # build de produção em dist/
npm run preview  # serve o build de produção
```

> Sem uma chave do random.org configurada, o app usa o gerador criptográfico seguro do navegador (`crypto.getRandomValues`). Ele continua funcionando 100% — apenas marca a origem como *fallback*.

### Deploy na Vercel

1. Importe o repositório na [Vercel](https://vercel.com/new) — ela detecta o Vite e a função serverless em `api/` automaticamente.
2. Em **Project Settings → Environment Variables**, adicione a chave abaixo (pegue a sua em [api.random.org/dashboard](https://api.random.org/dashboard)):

   | Nome | Valor |
   |------|-------|
   | `RANDOM_ORG_KEY` | sua chave da API do random.org |

   A chave fica **somente no servidor** (função `api/generate`), nunca é exposta no navegador, e sem ela o app ainda funciona via fallback.
3. Deploy. Pronto 🚀

---

## 🧠 A respeito dos números aleatórios

### Pseudoaleatório

É comum pensar que os números aleatórios gerados por computadores sejam realmente aleatórios, mas não é bem assim. Há algoritmos determinísticos por trás dessas implementações — entendendo os passos do algoritmo, você consegue prever qual número será gerado. Por isso, os "aleatórios" que conhecemos (como o `randint` do Python ou o `Math.random` do JavaScript) são, na verdade, **pseudoaleatórios**.

### Aleatório verdadeiro

Para gerar aleatoriedade de verdade é preciso recorrer a eventos físicos fora do nosso controle. O [random.org](https://www.random.org/) gera números a partir do **ruído atmosférico**, garantindo autenticidade na aleatoriedade. Felizmente eles oferecem uma API, usada aqui por uma pequena função serverless para montar os jogos.

### 🎥 Por que computadores não geram números aleatórios?

Vídeo do Pedro Loos explicando o assunto:

[![Por que computadores não conseguem gerar números aleatórios](https://img.youtube.com/vi/LqXnpIn2Uxs/maxresdefault.jpg)](https://www.youtube.com/watch?v=LqXnpIn2Uxs)

---

## 🐍 CLI original (Python)

A versão de linha de comando continua disponível em [`mega.py`](./mega.py):

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requeriments.txt
python mega.py
```

Boa sorte! 🍀
