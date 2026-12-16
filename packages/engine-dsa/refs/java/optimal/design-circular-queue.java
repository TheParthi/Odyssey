class Solution {
    private final int cap;
    private final int[] slots;
    private int head = 0, count = 0;

    public Solution(int k) {
        cap = k;
        slots = new int[k];
    }

    public boolean enqueue(int a1) {
        if (count == cap) return false;
        slots[(head + count) % cap] = a1;
        count++;
        return true;
    }

    public boolean full() {
        return count == cap;
    }

    public int rear() {
        if (count == 0) return -1;
        return slots[(head + count - 1) % cap];
    }

    public boolean dequeue() {
        if (count == 0) return false;
        head = (head + 1) % cap;
        count--;
        return true;
    }

    public int front() {
        if (count == 0) return -1;
        return slots[head];
    }

    public boolean empty() {
        return count == 0;
    }
}
