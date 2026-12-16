import java.util.*;

class Solution {
    public int[] solve(String s, String p) {
        char[] t = p.toCharArray();
        Arrays.sort(t);
        String target = new String(t);
        List<Integer> res = new ArrayList<>();
        for (int i = 0; i + p.length() <= s.length(); i++) {
            char[] win = s.substring(i, i + p.length()).toCharArray();
            Arrays.sort(win);
            if (new String(win).equals(target)) res.add(i);
        }
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
