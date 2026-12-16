import java.util.*;

class Solution {
    public int solve(Item[] items) {
        long total = 0;
        for (Item item : items) {
            long cost;
            long pq = (long) item.price * item.qty;
            if (item.rule.equals("regular")) cost = pq;
            else if (item.rule.equals("half")) cost = Math.floorDiv(pq, 2);
            else if (item.rule.equals("bogo")) cost = (long) item.price * ((item.qty + 1) / 2);
            else cost = item.qty >= 10 ? Math.floorDiv(pq * 9, 10) : pq;
            total += cost;
        }
        return (int) total;
    }
}
