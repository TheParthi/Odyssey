import java.util.*;

class Solution {
    public String[] solve(String[] features, String[] responses) {
        int f = features.length;
        int[] count = new int[f];
        for (int i = 0; i < f; i++) {
            int c = 0;
            for (String r : responses) {
                if (Arrays.asList(r.split(" ", -1)).contains(features[i])) {
                    c++;
                }
            }
            count[i] = c;
        }
        Integer[] order = new Integer[f];
        for (int i = 0; i < f; i++) {
            order[i] = i;
        }
        Arrays.sort(order, (a, b) -> count[a] != count[b] ? count[b] - count[a] : a - b);
        String[] out = new String[f];
        for (int i = 0; i < f; i++) {
            out[i] = features[order[i]];
        }
        return out;
    }
}
