import java.util.*;

class Solution {
    long best(List<Integer> left) {
        if (left.isEmpty()) return 0;
        long top = 0;
        for (int a = 1; a < left.size(); a++)
            for (int b = a + 1; b < left.size(); b++) {
                int[] trio = {left.get(0), left.get(a), left.get(b)};
                Arrays.sort(trio);
                List<Integer> rest = new ArrayList<>();
                for (int i = 0; i < left.size(); i++) if (i != 0 && i != a && i != b) rest.add(left.get(i));
                top = Math.max(top, trio[1] + best(rest));
            }
        return top;
    }
    public int solve(int[] piles) {
        List<Integer> l = new ArrayList<>();
        for (int p : piles) l.add(p);
        return (int) best(l);
    }
}
