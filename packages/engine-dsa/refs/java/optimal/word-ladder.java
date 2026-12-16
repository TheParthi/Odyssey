import java.util.*;

class Solution {
    public int solve(String startWord, String targetWord, String[] wordList) {
        Set<String> unused = new HashSet<>(Arrays.asList(wordList));
        unused.remove(startWord);
        ArrayDeque<String> words = new ArrayDeque<>();
        ArrayDeque<Integer> steps = new ArrayDeque<>();
        words.add(startWord);
        steps.add(1);
        while (!words.isEmpty()) {
            String word = words.poll();
            int s = steps.poll();
            if (word.equals(targetWord)) return s;
            char[] chars = word.toCharArray();
            for (int i = 0; i < chars.length; i++) {
                char orig = chars[i];
                for (char c = 'a'; c <= 'z'; c++) {
                    chars[i] = c;
                    String next = new String(chars);
                    if (unused.remove(next)) {
                        words.add(next);
                        steps.add(s + 1);
                    }
                }
                chars[i] = orig;
            }
        }
        return 0;
    }
}
