import java.util.*;

class Solution {
    private int[] bills;

    private boolean serve(int i, int fives, int tens) {
        if (i == bills.length) return true;
        int b = bills[i];
        if (b == 5) return serve(i + 1, fives + 1, tens);
        if (b == 10) return fives > 0 && serve(i + 1, fives - 1, tens + 1);
        if (tens > 0 && fives > 0 && serve(i + 1, fives - 1, tens - 1)) return true;
        return fives >= 3 && serve(i + 1, fives - 3, tens);
    }

    public boolean solve(int[] bills) {
        this.bills = bills;
        return serve(0, 0, 0);
    }
}
