import java.util.*;

class Solution {
    public Integer[] solve(String[][] ops) {
        List<String> words = new ArrayList<>();
        Integer[] out = new Integer[ops.length];
        for (int k = 0; k < ops.length; k++) {
            String op = ops[k][0], w = ops[k][1];
            if (op.equals("insert")) { words.add(w); out[k] = null; }
            else if (op.equals("erase")) { words.remove(w); out[k] = null; }
            else {
                int cnt = 0;
                for (String t : words) {
                    if (op.equals("countWordsEqualTo") && t.equals(w)) cnt++;
                    else if (op.equals("countWordsStartingWith") && t.startsWith(w)) cnt++;
                }
                out[k] = cnt;
            }
        }
        return out;
    }
}
