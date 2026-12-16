import java.util.*;

class WordDistance {
    Map<String, List<Integer>> pos = new HashMap<>();
    WordDistance(String[] wordsDict) {
        for (int k = 0; k < wordsDict.length; k++) pos.computeIfAbsent(wordsDict[k], x -> new ArrayList<>()).add(k);
    }
    int shortest(String w1, String w2) {
        List<Integer> a = pos.get(w1), b = pos.get(w2);
        int i = 0, j = 0, best = Integer.MAX_VALUE;
        while (i < a.size() && j < b.size()) {
            best = Math.min(best, Math.abs(a.get(i) - b.get(j)));
            if (a.get(i) < b.get(j)) i++; else j++;
        }
        return best;
    }
}

class Solution {
    public int[] solve(String[] wordsDict, String[][] queries) {
        WordDistance wd = new WordDistance(wordsDict);
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) out[q] = wd.shortest(queries[q][0], queries[q][1]);
        return out;
    }
}
