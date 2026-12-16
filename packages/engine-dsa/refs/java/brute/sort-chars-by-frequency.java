import java.util.*;

class Solution {
    public String[] solve(String s) {
        Set<Character> distinct = new LinkedHashSet<>();
        for (char ch : s.toCharArray()) distinct.add(ch);
        List<Object[]> pairs = new ArrayList<>();
        for (char ch : distinct) {
            int count = 0;
            for (char x : s.toCharArray()) if (x == ch) count++;
            pairs.add(new Object[] { ch, count });
        }
        pairs.sort((x, y) -> (int) y[1] != (int) x[1] ? (int) y[1] - (int) x[1] : Character.compare((char) x[0], (char) y[0]));
        String[] out = new String[pairs.size()];
        for (int i = 0; i < out.length; i++) out[i] = String.valueOf(pairs.get(i)[0]);
        return out;
    }
}
