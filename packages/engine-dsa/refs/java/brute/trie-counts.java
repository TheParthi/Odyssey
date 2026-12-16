import java.util.*;

class Solution {
    public int[] solve(String[][] ops) {
        List<String> words = new ArrayList<>();
        List<Integer> out = new ArrayList<>();
        for (String[] op : ops) {
            String kind = op[0], word = op[1];
            if (kind.equals("insert")) {
                words.add(word);
                continue;
            }
            if (kind.equals("erase")) {
                words.remove(word);
                continue;
            }
            int count = 0;
            for (String w : words) if (kind.equals("count") ? w.equals(word) : w.startsWith(word)) count++;
            out.add(count);
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
