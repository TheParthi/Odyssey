import java.util.*;

class Solution {
    public int[] solve(String[] wordsDict, String[][] queries) {
        WordDistance wd = new WordDistance(wordsDict);
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            out[q] = wd.shortest(queries[q][0], queries[q][1]);
        }
        return out;
    }
}

class WordDistance {
    private final String[] words;

    WordDistance(String[] wordsDict) {
        this.words = wordsDict;
    }

    int shortest(String word1, String word2) {
        int best = Integer.MAX_VALUE;
        for (int i = 0; i < words.length; i++) {
            for (int j = 0; j < words.length; j++) {
                if (words[i].equals(word1) && words[j].equals(word2)) {
                    best = Math.min(best, Math.abs(i - j));
                }
            }
        }
        return best;
    }
}
