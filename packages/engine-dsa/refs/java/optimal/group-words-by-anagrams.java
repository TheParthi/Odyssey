import java.util.*;

class Solution {
    public String[][] solve(String[] strs) {
        Map<String, List<String>> groups = new LinkedHashMap<>();
        for (String s : strs) {
            int[] counts = new int[26];
            for (char ch : s.toCharArray()) counts[ch - 'a']++;
            StringBuilder key = new StringBuilder();
            for (int c = 0; c < 26; c++) if (counts[c] > 0) key.append((char) ('a' + c)).append(counts[c]);
            groups.computeIfAbsent(key.toString(), x -> new ArrayList<>()).add(s);
        }
        String[][] out = new String[groups.size()][];
        int i = 0;
        for (List<String> g : groups.values()) out[i++] = g.toArray(new String[0]);
        return out;
    }
}
