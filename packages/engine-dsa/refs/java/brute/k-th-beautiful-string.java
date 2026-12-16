import java.util.*;

class Solution {
    public String solve(int n, int k) {
        List<String> all = new ArrayList<>();
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++) {
                char[] chars = new char[n];
                Arrays.fill(chars, 'a');
                chars[i] = 'b';
                chars[j] = 'b';
                all.add(new String(chars));
            }
        Collections.sort(all);
        return all.get(k - 1);
    }
}
