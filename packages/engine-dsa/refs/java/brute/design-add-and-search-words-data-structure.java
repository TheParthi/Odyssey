import java.util.*;

class Solution {
    public Boolean[] solve(String[][] ops) {
        List<String> words = new ArrayList<>();
        Boolean[] out = new Boolean[ops.length];
        for (int k = 0; k < ops.length; k++) {
            String p = ops[k][1];
            if (ops[k][0].equals("add")) { words.add(p); out[k] = null; continue; }
            boolean ok = false;
            for (int t = 0; t < words.size() && !ok; t++) {
                String w = words.get(t);
                ok = w.length() == p.length();
                for (int j = 0; j < p.length() && ok; j++) ok = p.charAt(j) == '.' || p.charAt(j) == w.charAt(j);
            }
            out[k] = ok;
        }
        return out;
    }
}
