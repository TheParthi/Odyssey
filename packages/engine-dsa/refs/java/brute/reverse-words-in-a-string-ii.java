import java.util.*;

class Solution {
    public String[] solve(String[] s) {
        List<String> words = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        for (String c : s) {
            if (c.equals(" ")) {
                words.add(cur.toString());
                cur.setLength(0);
            } else {
                cur.append(c);
            }
        }
        words.add(cur.toString());
        int pos = 0;
        for (int w = words.size() - 1; w >= 0; w--) {
            String word = words.get(w);
            for (int j = 0; j < word.length(); j++) {
                s[pos] = String.valueOf(word.charAt(j));
                pos++;
            }
            if (w > 0) {
                s[pos] = " ";
                pos++;
            }
        }
        return s;
    }
}
