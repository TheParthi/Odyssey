import java.util.*;

class Solution {
    public String[] solve(String[][] synonyms, String text) {
        Set<String> seen = new HashSet<>();
        seen.add(text);
        List<String> queue = new ArrayList<>();
        queue.add(text);
        int head = 0;
        while (head < queue.size()) {
            String[] words = queue.get(head++).split(" ", -1);
            for (int i = 0; i < words.length; i++) {
                for (String[] p : synonyms) {
                    String other = words[i].equals(p[0]) ? p[1] : words[i].equals(p[1]) ? p[0] : "";
                    if (other.isEmpty()) continue;
                    String[] copy = words.clone();
                    copy[i] = other;
                    String next = String.join(" ", copy);
                    if (seen.add(next)) queue.add(next);
                }
            }
        }
        List<String> out = new ArrayList<>(seen);
        Collections.sort(out);
        return out.toArray(new String[0]);
    }
}
