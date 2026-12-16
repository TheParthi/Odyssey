import java.util.*;

class Solution {
    private char[] half;
    private boolean[] used;
    private String mid = "";
    private List<String> out = new ArrayList<>();

    public String[] solve(String s) {
        int[] count = new int[26];
        for (char ch : s.toCharArray()) count[ch - 'a']++;
        StringBuilder h = new StringBuilder();
        for (int c = 0; c < 26; c++) {
            if (count[c] % 2 == 1) {
                if (!mid.isEmpty()) return new String[0];
                mid = String.valueOf((char) ('a' + c));
            }
            for (int k = 0; k < count[c] / 2; k++) h.append((char) ('a' + c));
        }
        half = h.toString().toCharArray();
        used = new boolean[half.length];
        build(new StringBuilder());
        return out.toArray(new String[0]);
    }

    private void build(StringBuilder path) {
        if (path.length() == half.length) {
            out.add(path + mid + new StringBuilder(path).reverse());
            return;
        }
        for (int i = 0; i < half.length; i++) {
            if (used[i] || (i > 0 && half[i] == half[i - 1] && !used[i - 1])) continue;
            used[i] = true;
            path.append(half[i]);
            build(path);
            path.deleteCharAt(path.length() - 1);
            used[i] = false;
        }
    }
}
