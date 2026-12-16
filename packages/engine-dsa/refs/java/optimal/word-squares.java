import java.util.*;

class Solution {
    private Map<String, List<String>> byPrefix = new HashMap<>();
    private List<String[]> res = new ArrayList<>();
    private List<String> square = new ArrayList<>();
    private int L;

    private void place(int k) {
        if (k == L) { res.add(square.toArray(new String[0])); return; }
        StringBuilder sb = new StringBuilder();
        for (String row : square) sb.append(row.charAt(k));
        for (String w : byPrefix.getOrDefault(sb.toString(), Collections.emptyList())) {
            square.add(w);
            place(k + 1);
            square.remove(square.size() - 1);
        }
    }

    public String[][] solve(String[] words) {
        String[] sorted = words.clone();
        Arrays.sort(sorted);
        L = sorted[0].length();
        for (String w : sorted)
            for (int p = 0; p <= L; p++) byPrefix.computeIfAbsent(w.substring(0, p), x -> new ArrayList<>()).add(w);
        place(0);
        return res.toArray(new String[0][]);
    }
}
