import java.util.*;

class Solution {
    public int[][] solve(String text, String[] words) {
        List<int[]> pairs = new ArrayList<>();
        for (String w : words)
            for (int i = 0; i + w.length() <= text.length(); i++)
                if (text.substring(i, i + w.length()).equals(w)) pairs.add(new int[]{i, i + w.length() - 1});
        pairs.sort((a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
        return pairs.toArray(new int[0][]);
    }
}
