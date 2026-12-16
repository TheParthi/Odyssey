import java.util.*;

class Solution {
    char[] letters; boolean[] used; List<String> out = new ArrayList<>(); StringBuilder path = new StringBuilder();
    void build() {
        if (path.length() == letters.length) {
            String p = path.toString();
            if (p.equals(new StringBuilder(p).reverse().toString())) out.add(p);
            return;
        }
        for (int i = 0; i < letters.length; i++) {
            if (used[i] || (i > 0 && letters[i] == letters[i - 1] && !used[i - 1])) continue;
            used[i] = true; path.append(letters[i]);
            build();
            path.deleteCharAt(path.length() - 1); used[i] = false;
        }
    }
    public String[] solve(String s) {
        letters = s.toCharArray(); Arrays.sort(letters); used = new boolean[letters.length];
        build();
        return out.toArray(new String[0]);
    }
}
