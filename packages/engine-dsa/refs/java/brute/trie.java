import java.util.*;

class Solution {
    public boolean[] solve(String[][] ops) {
        List<String> words = new ArrayList<>();
        List<Boolean> out = new ArrayList<>();
        for (String[] op : ops) {
            String kind = op[0], word = op[1];
            if (kind.equals("insert")) { words.add(word); continue; }
            boolean found = false;
            for (String w : words) {
                boolean hit = kind.equals("search") ? w.equals(word) : w.startsWith(word);
                if (hit) { found = true; break; }
            }
            out.add(found);
        }
        boolean[] res = new boolean[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
