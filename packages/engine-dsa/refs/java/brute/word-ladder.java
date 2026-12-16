import java.util.*;

class Solution {
    private boolean oneApart(String a, String b) {
        int diff = 0;
        for (int i = 0; i < a.length(); i++) {
            char other = i < b.length() ? b.charAt(i) : 0;
            if (a.charAt(i) != other) diff++;
        }
        return diff == 1;
    }

    public int solve(String startWord, String targetWord, String[] wordList) {
        Set<String> used = new HashSet<>();
        used.add(startWord);
        ArrayDeque<Object[]> queue = new ArrayDeque<>();
        queue.add(new Object[] { startWord, 1 });
        while (!queue.isEmpty()) {
            Object[] cur = queue.poll();
            String word = (String) cur[0];
            int steps = (Integer) cur[1];
            if (word.equals(targetWord)) return steps;
            for (String other : wordList) {
                if (!used.contains(other) && oneApart(word, other)) {
                    used.add(other);
                    queue.add(new Object[] { other, steps + 1 });
                }
            }
        }
        return 0;
    }
}
