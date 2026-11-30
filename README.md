# AI PDF Analyzer

An AI-powered PDF analysis application built using **Java, Spring Boot, Spring AI, and PostgreSQL with pgvector**. The application allows users to upload PDF documents and interact with their content through natural-language questions.

It uses **Retrieval-Augmented Generation (RAG)** to extract and process document content, generate vector embeddings, and retrieve relevant information to provide context-aware answers using Google's Gemini AI.

## 🚀 Key Features

- **PDF Upload:** Upload PDF documents for automated processing.
- **Text Extraction:** Extract textual content from PDFs using Spring AI document readers.
- **Document Chunking:** Split extracted content into smaller chunks for efficient processing.
- **Vector Embeddings:** Generate embeddings using Google's embedding model.
- **Vector Storage:** Store and manage document embeddings using PostgreSQL and pgvector.
- **AI-Powered Question Answering:** Ask natural-language questions about uploaded documents.
- **Context-Aware Responses:** Retrieve relevant document chunks to generate accurate, context-based answers.
- **Document-Based Retrieval:** Filter retrieved information using document IDs.

## 🛠️ Tech Stack

- **Language:** Java 21
- **Backend Framework:** Spring Boot 4
- **AI Framework:** Spring AI
- **LLM Integration:** Google Gemini
- **Database:** PostgreSQL 18
- **Vector Database:** pgvector
- **ORM:** Spring Data JPA
- **Build Tool:** Maven

## ⚙️ How It Works

1. Upload a PDF document through the REST API.
2. Extract text from the uploaded document.
3. Split the extracted content into smaller chunks.
4. Generate vector embeddings for each chunk.
5. Store the embeddings and associated metadata in PostgreSQL using pgvector.
6. Submit a question through the API.
7. Retrieve relevant document chunks using vector similarity search.
8. Pass the retrieved context to Gemini to generate an AI-powered response.

## 🎯 Project Objective

The primary objective is to build a practical RAG-based application that demonstrates the integration of Large Language Models, vector databases, document processing, and backend development to enable intelligent document interaction.

---

**Developed using Java, Spring Boot, Spring AI, Google Gemini, and PostgreSQL.**
