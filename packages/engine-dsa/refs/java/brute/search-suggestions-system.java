import java.util.*;

class Solution {
    public String[][] solve(String[] products, String searchWord) {
        String[] sorted = products.clone();
        Arrays.sort(sorted);
        String[][] out = new String[searchWord.length()][];
        for (int p = 1; p <= searchWord.length(); p++) {
            String prefix = searchWord.substring(0, p);
            List<String> row = new ArrayList<>();
            for (String s : sorted) if (row.size() < 3 && s.startsWith(prefix)) row.add(s);
            out[p - 1] = row.toArray(new String[0]);
        }
        return out;
    }
}
