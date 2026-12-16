import java.util.*;

class Solution {
    private final int[] a;
    private final int cap;
    private int front = 0, count = 0;

    public Solution(int cap) {
        this.cap = cap;
        this.a = new int[cap];
    }

    public void push(int x) {
        if (count < cap) {
            a[(front + count) % cap] = x;
            count++;
        }
    }

    public int peek() {
        return count == 0 ? -1 : a[front];
    }

    public int pop() {
        if (count == 0) return -1;
        int v = a[front];
        front = (front + 1) % cap;
        count--;
        return v;
    }

    public int size() {
        return count;
    }

    public boolean isEmpty() {
        return count == 0;
    }
}
