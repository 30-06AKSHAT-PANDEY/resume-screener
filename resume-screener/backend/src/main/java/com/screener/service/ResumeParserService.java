package com.screener.service;

import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
public class ResumeParserService {

    public String extractText(MultipartFile file) throws IOException {
        String filename = file.getOriginalFilename();
        if (filename == null) throw new IllegalArgumentException("Filename is null");

        String lower = filename.toLowerCase();
        if (lower.endsWith(".pdf")) {
            return extractFromPdf(file.getInputStream());
        } else if (lower.endsWith(".docx")) {
            return extractFromDocx(file.getInputStream());
        } else {
            throw new IllegalArgumentException("Unsupported file type. Use PDF or DOCX.");
        }
    }

    private String extractFromPdf(InputStream is) throws IOException {
        try (PDDocument document = PDDocument.load(is)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String text = stripper.getText(document);
            return cleanText(text);
        }
    }

    private String extractFromDocx(InputStream is) throws IOException {
        try (XWPFDocument document = new XWPFDocument(is)) {
            List<XWPFParagraph> paragraphs = document.getParagraphs();
            String text = paragraphs.stream()
                    .map(XWPFParagraph::getText)
                    .collect(Collectors.joining("\n"));
            return cleanText(text);
        }
    }

    private String cleanText(String text) {
        if (text == null) return "";
        return text
                .replaceAll("[\\r\\n]+", "\n")
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\n ", "\n")
                .trim();
    }

    public Integer extractYearsExperience(String text) {
        // Simple heuristic — Python bridge does the full NLP
        java.util.regex.Pattern p = java.util.regex.Pattern.compile(
                "(\\d+)\\+?\\s*(?:years?|yrs?)\\s*(?:of\\s*)?(?:experience|exp)",
                java.util.regex.Pattern.CASE_INSENSITIVE);
        java.util.regex.Matcher m = p.matcher(text);
        int max = 0;
        while (m.find()) {
            int val = Integer.parseInt(m.group(1));
            if (val > max && val < 50) max = val;
        }
        return max > 0 ? max : null;
    }
}
