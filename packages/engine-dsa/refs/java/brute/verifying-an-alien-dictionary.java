import java.util.*;

class Solution {
    public boolean solve(String[] words, String order) {
        int[] rank = new int[128];
        for (int i = 0; i < 26; i++) rank[order.charAt(i)] = i;
        String[] keys = new String[words.length];
        for (int w = 0; w < words.length; w++) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < words[w].length(); i++) sb.append((char) ('a' + rank[words[w].charAt(i)]));
            keys[w] = sb.toString();
        }
        String[] sorted = keys.clone();
        Arrays.sort(sorted);
        for (int i = 0; i < keys.length; i++) if (!keys[i].equals(sorted[i])) return false;
        return true;
    }
}
