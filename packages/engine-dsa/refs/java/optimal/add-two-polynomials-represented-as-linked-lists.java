import java.util.*;

class Solution {
    public int[][] solve(int[][] terms1, int[][] terms2) {
        List<int[]> out = new ArrayList<>();
        int i = 0, j = 0;
        while (i < terms1.length && j < terms2.length) {
            if (terms1[i][1] > terms2[j][1]) out.add(terms1[i++]);
            else if (terms1[i][1] < terms2[j][1]) out.add(terms2[j++]);
            else {
                int c = terms1[i][0] + terms2[j][0];
                if (c != 0) out.add(new int[] { c, terms1[i][1] });
                i++; j++;
            }
        }
        while (i < terms1.length) out.add(terms1[i++]);
        while (j < terms2.length) out.add(terms2[j++]);
        return out.toArray(new int[0][]);
    }
}
