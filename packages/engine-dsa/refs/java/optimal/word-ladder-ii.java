import java.util.*;

class Solution {
    private final Map<String, Integer> level = new HashMap<>();
    private final List<List<String>> paths = new ArrayList<>();
    private String startWord;

    private void back(String word, List<String> path) {
        if (word.equals(startWord)) {
            List<String> p = new ArrayList<>(path);
            Collections.reverse(p);
            paths.add(p);
            return;
        }
        int want = level.get(word) - 1;
        char[] chars = word.toCharArray();
        for (int i = 0; i < chars.length; i++) {
            char orig = chars[i];
            for (char c = 'a'; c <= 'z'; c++) {
                chars[i] = c;
                String prev = new String(chars);
                Integer lv = level.get(prev);
                if (lv != null && lv == want) {
                    path.add(prev);
                    back(prev, path);
                    path.remove(path.size() - 1);
                }
            }
            chars[i] = orig;
        }
    }

    public String[][] solve(String startWord, String targetWord, String[] wordList) {
        this.startWord = startWord;
        level.put(startWord, 1);
        Set<String> unused = new HashSet<>(Arrays.asList(wordList));
        unused.remove(startWord);
        ArrayDeque<String> queue = new ArrayDeque<>();
        queue.add(startWord);
        while (!queue.isEmpty()) {
            String word = queue.poll();
            if (word.equals(targetWord)) break;
            char[] chars = word.toCharArray();
            for (int i = 0; i < chars.length; i++) {
                char orig = chars[i];
                for (char c = 'a'; c <= 'z'; c++) {
                    chars[i] = c;
                    String next = new String(chars);
                    if (unused.remove(next)) {
                        level.put(next, level.get(word) + 1);
                        queue.add(next);
                    }
                }
                chars[i] = orig;
            }
        }
        if (!level.containsKey(targetWord)) return new String[0][];
        List<String> start = new ArrayList<>();
        start.add(targetWord);
        back(targetWord, start);
        paths.sort(Comparator.comparing(p -> String.join(" ", p)));
        String[][] out = new String[paths.size()][];
        for (int i = 0; i < out.length; i++) out[i] = paths.get(i).toArray(new String[0]);
        return out;
    }
}
